#pragma once
#include "burst_bus.h"
// K151 position mode. Only the torque ceiling may be lowered with the write lock on.
// Dynamic limits from the current unit only. No absolute cross-device targets.
struct Head {
    BurstBus bus;
    bool uart=false, powered=false, armed=false;
    int axis=0, fault=0, pos[3]={0,-1,-1};
    int home[3]={},centre[3]={};
    // The original centred gesture spanned +/-24 ticks plus a 16 tick step.
    // Keep those same absolute endpoints even after a take settles off centre.
    static constexpr int YawReference=24, YawStep=16;
    static constexpr int YawSpan=YawReference+YawStep;
    static constexpr int YawRest=YawSpan-YawStep/2;
    int yawReference(int p) const {
        return std::max(home[1]-YawReference,std::min(p,home[1]+YawReference));
    }
    int path[3], total=0, leg=0, from=0, speed=120, load=0, actualTorque=0, moving=0;
    uint32_t sent=0, checked=0, activity=0, lastHost=0;
    static int word(const uint8_t* p){return int(p[0])*256+p[1];}
    int lower(int id){return std::max(20,home[id]-(id==1?409:0));}
    int upper(int id){return std::min(1003,home[id]+(id==1?409:268));}
    bool inside(int id,int v){return v>=lower(id)&&v<=upper(id);}
    // The pitch origin is factory zero + 10 ticks. The relaxed servo may
    // settle just below this software floor. Readings are not target positions.
    bool observed(int id,int p){
        return inside(id,p)||(id==2&&p>=20&&p<lower(2)&&p>=home[2]-2);
    }
    bool pitchAtStart(int p){return observed(2,p)&&p<=home[2]+18;}
    static bool readable(int id,int v){return (id==1||id==2)&&v>=20&&v<=1003;}
    struct Sample {
        unsigned seq=0,time=0,ms=0;
        int id=0,op=0,part=0,want=0,goal=0,begin=0,end=0,rest=0,peak=0,
            speed=0,limit=0,reason=0,n=0,first=-1,volts=0,temp=0;
    } log[32], trial;
    unsigned seq=0;
    bool tracking=false,settling=false;
    uint32_t stable=0,changed=0,done=0,maxMs=0;
    int lastPos=0,progress=0,limit[3]={},factory[3]={},asked[3]={},gesture=0;
    int which=0,recovery=0;
    // 1 reached, 2 partial, 3 stationary, 4 load, 5 stop, 6 feedback, 7 boundary, 8 already home, 9 short reversal, 10 too far
    void finish(int reason){
        if(!tracking)return;
        if(reason)trial.reason=reason;
        trial.rest=pos[trial.id];trial.seq=++seq;
        log[(seq-1)%32]=trial;tracking=false;settling=false;
    }
    void mark(){
        trial=Sample{};tracking=true;
        trial.id=axis;trial.op=gesture;trial.part=leg;
        trial.want=asked[leg];trial.goal=path[leg];trial.begin=trial.rest=trial.end=pos[axis];
        trial.limit=limit[axis];trial.speed=speed;trial.time=millis();
    }
    struct Diagnostic {
        int reason=0, reg=-1, comm=0, model=-1, lo=-1, hi=-1, lock=-1, torque=-1;
        int mv=-1, velocity=-1, status=-1, volts=-1, temp=-1, peak=-1, ms=-1;
        int first=0, attempts=0;
    } diag[3];
    bool read(int id,bool full=false){
        uint8_t c[18],d[9],s[11];
        auto& r=diag[id];r.reason=r.comm=0;
        auto fail=[&](int reason){r.reason=reason;which=id;return false;};
        auto take=[&](int addr,uint8_t* p,int n){
            r.reg=addr;
            if(bus.Read(id,addr,p,n)!=n){r.comm=bus.getLastError();return fail(1);}
            if(bus.getState()){r.status=bus.getState();return fail(2);}
            return true;
        };
        if(full){
            if(!take(0,c,18))return false;
            r.lo=word(c+9);r.hi=word(c+11);r.model=word(c+3);
            if(c[5]!=id||r.model!=1284)return fail(3);
            if(r.lo!=20||r.hi!=1003)return fail(4);
            limit[id]=word(c+16);
            if(limit[id]<1||limit[id]>1000)return fail(11);
        }
        if(!take(40,d,9)||!take(56,s,11))return false;
        pos[id]=word(s);r.peak=load=word(s+4)&~1024;
        r.mv=moving=s[10];r.torque=actualTorque=d[0];r.lock=d[8];
        r.velocity=word(s+2)&~1024;
        r.status=s[9];r.volts=s[6];r.temp=s[7];
        if(d[8]!=1)return fail(5);
        if(d[1]||s[8]||s[9])return fail(6);
        if(s[6]<45||s[6]>60||s[7]<5||s[7]>50||load>1000)return fail(7);
        return true;
    }
    bool idle(int id){
        if(!read(id,true))return false;
        auto &r=diag[id];which=id;
        if(actualTorque){r.reason=8;return false;}
        if(moving||r.velocity){r.reason=9;return false;}
        if(!readable(id,pos[id])){r.reason=10;return false;}
        return true;
    }
    bool ack(int v){return v==1 && !bus.getState();}
    bool release(int id){
        if(!powered || !uart)return false;
        bool ok=ack(bus.EnableTorque(id,0));
        return read(id) && !actualTorque && ok;
    }
    void powerOff(int why){
        armed=false;axis=0;
        if(powered){
            if(lamp.digitalWrite(0,false))powered=false;
            else why=6;
        }
        if(uart){bus.end();uart=false;}
        fault=why;
    }
    void cut(int why=0){
        if(tracking)trial.ms=millis()-trial.time;
        if(powered && uart && axis && !settling){
            int prev=which;
            Diagnostic old=diag[axis];
            bool off=release(axis);
            if(why){diag[axis]=old;which=prev;}
            if(!off&&!why)why=6;
        }
        finish(why?6:5);powerOff(why);
    }
    // probeOnly never issues a servo write, even in the failure path.
    bool arm(bool probeOnly=false){
        if(powered||!leds||armed)return false;
        which=0;fault=0;recovery=0;
        for(int i:{1,2}){pos[i]=-1;diag[i]=Diagnostic{};}
        powered=true;
        if(!lamp.digitalWrite(0,false)||!lamp.setDirection(0,true)||
            !lamp.setPullMode(0,m5::PY32IOExpander_Class::pull_up)||!lamp.digitalWrite(0,true)){
            powerOff(1);return false;
        }
        uint32_t on=millis();
        delay(650);
        // Bring the UART up after the rail, as in the previously verified passive board.
        uart=bus.begin(UART_NUM_1,1000000,6,7);
        if(!uart){powerOff(1);return false;}
        bus.IOTimeOut=15;
        int passed[3]={},last[3]={};
        for(int k=0;k<10 && millis()-on<1810;k++){
            bool fatal=false;
            for(int i:{1,2}){
                auto &r=diag[i];
                r.attempts++;
                if(!idle(i)){
                    passed[i]=0;
                    if(!r.first)r.first=r.reason==1?r.comm:100+r.reason;
                    // A transient speed reading resets the idle streak. Never power
                    // a moving shaft. Require two fresh still samples within the same window.
                    if(r.reason!=9 && (r.reason!=1 || r.comm!=1))fatal=true;
                }else{
                    if(r.ms<0)r.ms=millis()-on;
                    if(passed[i]&&abs(pos[i]-last[i])>2){r.reason=9;fatal=true;}
                    last[i]=pos[i];passed[i]++;
                }
            }
            if(fatal)break;
            if(millis()-on>=820 && passed[1]>=2 && passed[2]>=2){
                which=0;
                for(int i:{1,2}){factory[i]=limit[i];}
                if(probeOnly){powerOff(0);return !powered;}
                activity=lastHost=millis();armed=true;return true;
            }
            delay(102);
        }
        which=diag[1].reason?1:2;
        powerOff(diag[which].reason==10?3:2);
        return false;
    }
    // FEETECH SCSCL 16..17, temporary only. Recheck lock 48 immediately
    // before changing the ceiling and verify the readback before any position write.
    bool setLimit(int id,int percent){
        if(percent<20||percent>55||!factory[id])return false;
        int next=std::min(factory[id],percent*10);
        if(next==limit[id])return true;
        uint8_t protect=0;
        if(bus.Read(id,48,&protect,1)!=1||bus.getState()||protect!=1)return false;
        if(!ack(bus.writeWord(id,16,next)))return false;
        return idle(id)&&limit[id]==next;
    }
    // Extended paths are possible only through the reviewed ACT command.
    bool acting=false;
    int excursion=0;
    static int ticks(int degrees){return degrees*16/5;}
    bool validLeg(int id,int p,int v){
        if(!inside(id,v)||!readable(id,p))return false;
        if(!acting)return abs(p-v)<=48 && abs(v-home[id])<=52;
        if(!observed(id,p)||(p<lower(id)&&v<=p))return false;
        int origin=id==1?home[1]:centre[2];
        if(abs(v-origin)>excursion||abs(p-origin)>excursion+8)return false;
        if(id==1 && std::max(v,p)>1000)return false;
        return abs(v-p)<=(gesture==5?2:1)*excursion+8;
    }
    bool target(){
        const int v=path[leg],p=pos[axis];
        if(!validLeg(axis,p,v))return false;
        mark();from=lastPos=p;stable=progress=0;
        sent=checked=changed=millis();
        maxMs=uint32_t(abs(v-p)*1300/speed)+650;
        return ack(bus.WritePos(axis,v,0,speed));
    }
    // HOME is internal only, never accepted as a movie opcode.
    static constexpr int HomeOp=6, HomeBand=8, HomeReach=48;
    bool quietRelease(const Sample& v){
        return armed && powered && !fault && !axis && !tracking && !settling &&
            !actualTorque && !moving && !diag[v.id].velocity &&
            std::max(v.peak,load)<std::min(450,v.limit*8/10) &&
            observed(v.id,v.rest) && abs(v.rest-v.end)<=2 &&
            (v.reason!=3 || abs(v.rest-v.begin)<2);
    }
    enum class Start { Refused, Issued, AtPitchFloor };
    Start start(int op,int degrees,int pace,int percent,bool perform=false){
        int cap=(op==2||op==3)?(perform?128:12):op==5?(perform?30:7):op==4&&perform?20:5;
        if(!armed||!powered||!uart||fault||axis||tracking||settling||
           op<0||op>HomeOp||degrees<1||
           degrees>cap||pace!=0||(perform&&(op<2||op>5))||
           percent<20||percent>55)return Start::Refused;
        const int id=(op==0||op==1||op==4)?2:1;
        if(!idle(id)){cut(2);return Start::Refused;}
        int p=pos[id];
        if(op==HomeOp){
            if(!inside(1,p)||abs(p-home[1])<=HomeBand||abs(p-home[1])>HomeReach||
               abs(p-centre[1])>2||load>=std::min(450,limit[1]*8/10))return Start::Refused;
        }else if(id==1 && abs(p-home[1])>YawRest)return Start::Refused;
        // Only wire command 2 (internal operation 1) can run out of downward
        // travel at a valid resting position. Confirm both axes and re-read pitch.
        // Never arm torque, write a target, synthesize a STEP or compensate.
        if(op==1 && pitchAtStart(p) && p-lower(2)<2){
            auto unloaded=[&](int i){return diag[i].peak<std::min(650,limit[i]*9/10);};
            if(!unloaded(2)||!idle(1)||!inside(1,pos[1])||abs(pos[1]-home[1])>48||
               !unloaded(1)||!idle(2)||!unloaded(2)||!pitchAtStart(pos[2])||
               pos[2]-lower(2)>=2||abs(pos[2]-p)>1){
                cut(4);return Start::Refused;
            }
            return Start::AtPitchFloor;
        }
        // An installed axis resting outside its nominal arc may still move
        // toward that arc. Never jump directly to the limit on a small input.
        acting=perform;
        const int step=acting?ticks(degrees):(degrees*16+2)/5;
        excursion=step;
        if(acting){
            if(!observed(id,p)||abs(p-centre[id])>HomeBand||
               (id==1&&centre[1]!=home[1])||load>=std::min(450,limit[id]*8/10))return Start::Refused;
            if(id==1&&(!idle(2)||!pitchAtStart(pos[2])||
                !idle(1)||abs(pos[1]-p)>2))return Start::Refused;
        }
        gesture=op;leg=0;total=1;speed=160;
        asked[0]=p+((op==0||op==2)?step:-step);
        if(op==4){
            // Return to the gesture’s local reference within the factory limits.
            asked[0]=centre[2]+step;asked[1]=centre[2];total=2;
            if(abs(p-asked[0])<=2){asked[0]=centre[2];total=1;}
        }
        if(op==5){
            // Both endpoints anchored in one frame. From a side, cross first.
            int delta=p-centre[1];
            int dir=delta>0?-1:1;
            if(abs(delta)>step+12)dir=-dir;
            asked[0]=centre[1]+dir*step;asked[1]=centre[1]-dir*step;
            asked[2]=centre[1];total=3;
        }
        // Small single-direction gestures end at their starting reference.
        if(op<4){asked[1]=centre[id];total=2;}
        if(acting){
            if(op==2||op==3)asked[0]=home[1]+(op==2?step:-step);
            for(int i=0;i<total;i++){
                if(!inside(id,asked[i])||asked[i]>1000)return Start::Refused;
            }
        }else if(op==HomeOp){
            asked[0]=home[1];
        }else if(id==1){
            // Only shorten an intended move. Never send a separate recenter
            // command or use a clamped value instead of the physical reading.
            asked[0]=std::max(p-step,std::min(p+step,asked[0]));
            for(int i=0;i<total;i++){
                asked[i]=std::max(home[1]-YawSpan,std::min(home[1]+YawSpan,asked[i]));
            }
        }
        for(int i=0;i<total;i++)path[i]=std::max(lower(id),std::min(upper(id),asked[i]));
        which=fault=0;activity=lastHost=millis();
        axis=id;
        // A small gesture must not quietly start with a large sweep. An
        // explicit return command is independent of the gesture amplitude.
        if((op==4||op==5)&&abs(p-path[0])>2*step+12){
            mark();finish(10);axis=0;return Start::Refused;
        }

        if((!inside(id,p)&&(abs(path[0]-p)>abs(asked[0]-p)||
           (p<lower(id)?asked[0]<=p:asked[0]>=p)))||
            abs(path[0]-p)<2||!validLeg(id,p,path[0])){
            mark();finish(7);axis=0;return Start::Refused;
        }
        if(!setLimit(id,percent)){
            which=id;diag[id].reason=11;cut(7);return Start::Refused;
        }
        if(abs(pos[id]-p)>2){cut(4);return Start::Refused;}
        if(!ack(bus.WritePos(id,pos[id],0,speed))||!ack(bus.EnableTorque(id,1))||!target()){
            cut(4);return Start::Refused;
        }
        return Start::Issued;
    }
    void settle(int reason){
        trial.ms=millis()-sent;trial.reason=reason;
        if(!release(axis)){cut(6);return;}
        if(reason!=1)total=leg+1;
        settling=true;done=millis();
    }
    void tick(uint32_t now){
        if(!armed)return;
        if(now-lastHost>2400||now-activity>60000){cut();return;}
        if(!axis||now-checked<30)return;
        checked=now;
        if(settling){
            if(now-done<120)return;
            if(!read(axis)||actualTorque||!readable(axis,pos[axis])||
               abs(pos[axis]-trial.end)>10){cut(6);return;}
            finish(0);axis=0;return;
        }
        if(!read(axis)||!actualTorque){cut(4);return;}
        const int p=pos[axis],g=path[leg],distance=abs(p-g);
        trial.end=p;trial.n++;trial.peak=std::max(load,trial.peak);
        trial.volts=diag[axis].volts;trial.temp=diag[axis].temp;
        if((acting&&!observed(axis,p))||p<std::min(from,g)-10||p>std::max(from,g)+10){cut(4);return;}
        if(abs(p-lastPos)>=2){
            changed=now;lastPos=p;progress=std::max(progress,abs(p-from));
            if(trial.first<0)trial.first=now-sent;
        }
        if(distance<=4 && !moving){
            if(!stable)stable=now;
            if(now-stable>=60){
                if(leg+1>=total){settle(1);return;}
                trial.ms=millis()-sent;finish(1);leg++;
                if(!target())cut(4);
                return;
            }
        }else stable=0;
        // Permit an early REVERSAL only after genuine travel across the desired
        // side, no recent movement and low effort. Never label this reached.
        // If a long outward leg stops slightly short at low effort, return
        // from the measured position. Never drive farther into the stall.
        if(acting && gesture!=5 && leg==0 && total==2 && distance>4 && distance<=12 &&
           progress>=excursion/2 && (p-from)*(g-from)>0 && !moving && !diag[axis].velocity &&
           now-changed>=150 && now-sent<maxMs && load<std::min(450,trial.limit*8/10)){
            trial.ms=now-sent;finish(9);leg++;
            if(!target())cut(4);
            return;
        }
        if(gesture==5 && leg+1<total && distance>4 && distance<=std::min(16,std::max(12,abs(g-centre[1])*3/4)) &&
           now-changed>=120 && now-sent<maxMs && !diag[axis].velocity &&
           load<std::min(450,trial.limit*8/10) &&
           (p-centre[1])*(g>centre[1]?1:-1)>=std::max(2,abs(g-centre[1])/3) &&
           (p-from)*(g>from?1:-1)>=std::max(2,abs(g-from)/3)){
            trial.ms=millis()-sent;finish(9);leg++;
            if(!target())cut(4);
            return;
        }
        // A missed target is a measurement. Release this gesture and stay
        // available for a new manual trial, never push harder or retry.
        if(distance>4 && load>=std::min(650,trial.limit*9/10) && now-changed>=180){
            settle(4);return;
        }
        if(now-changed>=420||now-sent>maxMs){
            settle(distance<=4?1:progress>=2?2:3);
        }
    }
};
static Head head;
