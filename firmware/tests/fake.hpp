// Host-only. Deterministic fake clock, motor bus and expander.
#include <cstdint>
#include <cassert>
#include <algorithm>
#include <cstdio>
static uint32_t t=300;
uint32_t millis(){return t;}
void delay(int n){t+=n;}

namespace m5{struct PY32IOExpander_Class{enum {pull_up=1};
 bool begin(){return true;} int lit=0;void setLedCount(int){}void setDriveMode(int,bool){} void setLedColor(int,int r,int g,int b){lit=r+g+b;}void refreshLeds(){}
 bool on=false;
 bool digitalWrite(int i,bool v){assert(i==0||i==13);on=v;return true;}
 bool setDirection(int,bool){return true;}
 bool setPullMode(int,int){return true;}
};}
constexpr int UART_NUM_1=1;
struct BurstBus {
 int trace[3]={},peaks[3]={},traceSize=0,traceIndex=0,transient=0;
 int pitchMin=1024;
 int yawShort=0;int cap[3]={0,1000,1000}, capWrites=0, maxWalk=500, load=0;bool protectedNow=true,canSet=true;
 int temp=21;int position[3]={0,500,522},torque[3]={},writes=0;
 int IOTimeOut=0, missing=0, lastError=0, torqueWrites=0;
 void end(){} int getLastError(){return lastError;}
 bool config=true,frozen=false,bad=false,inMotion=false;
 bool begin(int,int,int,int){return true;}
 int Read(int id,int addr,uint8_t *p,int n){
    if(id==1&&missing>0){missing--;lastError=1;return 0;}lastError=0;
    std::fill(p,p+n,0);
    if(!addr){p[3]=5;p[4]=4;p[5]=id;p[10]=20;p[11]=3;p[12]=config?235:0;}
    if(!addr&&n>=18){p[16]=cap[id]>>8;p[17]=cap[id];}
    if(addr==48)p[0]=protectedNow;
    if(addr==56){p[4]=load>>8;p[5]=load;}
    if(addr==40){p[0]=torque[id];p[8]=1;}
    if(addr==56&&transient>0){--transient;p[3]=50;}
    if(addr==56){p[0]=position[id]>>8;p[1]=position[id];p[6]=51;p[7]=temp;p[9]=bad;p[10]=inMotion;}
    return n;
 }
 int getState(){return 0;}
 int EnableTorque(int id,int v){torqueWrites++;torque[id]=v;return 1;}
 int writeWord(int id,int reg,int v){
    assert(reg==16&&protectedNow&&!torque[id]&&v>0&&v<=1000);
    capWrites++;if(canSet)cap[id]=v;return 1;
 }
 int WritePos(int id,int v,int,int speed){
    if(id==2&&torque[id])pitchMin=std::min(pitchMin,v);
    assert(speed<=160&&cap[id]<=550);
    assert(torque[id]||v==position[id]);
    assert(abs(v-position[id])<=(id==1?417:72));
    if(id==1&&torque[id]&&traceIndex<traceSize){
        position[id]=trace[traceIndex];load=peaks[traceIndex++];
    }else if(!frozen){
        int delta=v-position[id];
        if(id==1&&yawShort)delta=(delta<0?-1:1)*std::max(0,abs(delta)-yawShort);
        position[id]+=std::clamp(delta,-maxWalk,maxWalk);
    }
    writes++;return 1;
 }
};
