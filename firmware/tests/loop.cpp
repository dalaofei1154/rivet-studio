// Host substitutes only. The firmware's main loop and guards are compiled unchanged.
#include "fake.hpp"
#include <string>
#include <vector>
#include <fstream>
#include <cstdarg>
#include <cstring>
#include <iterator>
#include <iostream>
using std::string;
static bool buttonDown=false,cal=true,goodAmp=true,goodHash=true;
using nvs_handle_t=int;
using nvs_open_mode_t=int;
using esp_err_t=int;
constexpr int NVS_READONLY=0,ESP_OK=0,ESP_ERR_NOT_SUPPORTED=-1,ESP_ERR_NVS_READ_ONLY=-2;
extern "C" int __real_nvs_open(const char*,int,int*){return cal?0:-1;}
int nvs_get_i32(int,const char*,int32_t*v){*v=500;return 0;}
void nvs_close(int){}
bool psramFound(){return true;}
void* ps_malloc(size_t n){return malloc(n);}
namespace lgfx{using rgb565_t=uint16_t;constexpr int board_M5StackChan=27;}
constexpr int ESP_PARTITION_TYPE_APP=0,ESP_PARTITION_SUBTYPE_APP_OTA_0=16,ESP_PARTITION_SUBTYPE_APP_OTA_1=17;
struct esp_partition_t{unsigned address,size,type,subtype;};
esp_partition_t slot={0x20000,0x4f0000,0,16};
const esp_partition_t *esp_ota_get_running_partition(){return &slot;}
int esp_efuse_mac_get_default(uint8_t *id){for(int i=0;i<6;i++)id[i]=i;return 0;}
int esp_partition_get_sha256(const esp_partition_t *,uint8_t *hash){memset(hash,0xab,32);return goodHash?0:-1;}
struct panic_info_t{};
#define IRAM_ATTR
#include "preserve.cpp"
#define nvs_open __wrap_nvs_open
struct IO {
 string in,out;
 void begin(int){}void setRxBufferSize(int){}
 int available(){return int(in.size());}
 int read(){int x=(uint8_t)in[0];in.erase(0,1);return x;}
 size_t read(uint8_t* p,int n){memcpy(p,in.data(),n);in.erase(0,n);return n;}
 void println(const char*s){out+=string(s)+"\n";}
 void printf(const char* fmt,...){va_list ap;va_start(ap,fmt);char tmp[256];vsnprintf(tmp,256,fmt,ap);va_end(ap);out+=tmp;}
} Serial;
struct {
 int board=27;int getBoard(){return board;}
 struct Config{bool internal_spk,internal_mic,internal_imu,internal_rtc;};
 Config config(){return {false,true,true,true};}
 void begin(Config cfg){assert(cfg.internal_spk&&!cfg.internal_mic&&!cfg.internal_imu&&!cfg.internal_rtc);}
 struct {void setBrightness(int){}void fillScreen(int){}int width(){return 320;}int height(){return 240;}
 void setTextSize(int){}void setCursor(int,int){}void print(const char*){}
 unsigned draws=0;void pushImage(int x,int y,int w,int h,const uint16_t*p){assert(p&&x==0&&w==320&&h>0&&y>=0&&y+h<=240);draws++;}
 }Display;
 struct {bool isEnabled(){return true;}void update(int){}unsigned getCount(){return buttonDown;}
 struct Detail{bool isPressed()const{return buttonDown;}};Detail getDetail(int){return {};}
 }Touch;
 struct {uint32_t endTime=0;bool begin(){return true;}void setVolume(int){}void setChannelVolume(int,int){}
 struct Config{int sample_rate=44100;};Config config(){return {};}
 void stop(int){endTime=0;}void end(){endTime=0;}bool isPlaying(int){return endTime>millis();}
 bool playRaw(const int16_t *s,int n,int rate,bool,int,int){assert(s&&rate==16000);endTime=millis()+n/16;return true;}
 }Speaker;
 struct {
  bool readRegister(int addr,int reg,uint8_t*d,int count,int freq){
   assert(addr==0x36&&count==2&&freq==400000);
   unsigned v=reg==4?0x4040:reg==5?8:reg==6?0x14c7:0x64;
   d[0]=v>>8;d[1]=v;return goodAmp;
  }
 }In_I2C;
} M5;
#include "director.cpp"

static void send(string data){
 assert(Serial.in.empty());Serial.in=std::move(data);
 for(int i=0;!Serial.in.empty();++i){assert(i<20000);loop();}
}
static void idle(){
 assert(mode==Idle&&!head.powered&&!head.armed&&!lamp.on&&!lamp.lit&&!M5.Speaker.isPlaying(7)&&!buf);
}
static void load(const string &s,bool ok=true){
 Serial.out.clear();send("RS2 HELLO\n");assert(Serial.out=="RS2 K151 V1\n");
 char line[100];snprintf(line,100,"RS2 LOAD %u %x\n",unsigned(s.size()),rs2::crc32((const uint8_t*)s.data(),s.size())+(ok?0:1));send(line);
 assert(mode==Loading&&Serial.out.find("RS2 ACK 0\n")!=string::npos);
 for(size_t k=0;k<s.size();k+=STEP){
  send(s.substr(k,STEP));
  if(k+STEP<s.size())assert(Serial.out.find("RS2 ACK "+std::to_string(k+STEP)+"\n")!=string::npos);
 }
 if(ok){
  assert(mode==Ready&&!head.armed&&!head.powered&&!M5.Speaker.isPlaying(7));
  assert(Serial.out.find("RS2 READY ")!=string::npos);
 }else{idle();assert(Serial.out.find("RS2 ERROR DATA")!=string::npos);}
}
static void resetPose(){
 head.bus.position[1]=500;head.bus.position[2]=522;
 head.bus.cap[1]=head.bus.cap[2]=1000;
}
static void complete(const string&s){
 resetPose();load(s);int writes=head.bus.writes;
 if(!movie.moves)cal=false;
 send("RS2 GO\n");assert(mode==Playing);
 for(int k=0;k<15000&&mode==Playing;k++){if(k%100==0)send("RS2 PING\n");else loop();}
 if(Serial.out.find("RS2 DONE ")==string::npos)std::cerr<<Serial.out.substr(Serial.out.find("RS2 READY "));
 idle();assert(Serial.out.find("RS2 DONE ")!=string::npos);
 assert(shown==movie.count&&issued==movie.moves&&partial==0);
 if(!movie.moves)assert(writes==head.bus.writes);
 else assert(writes<head.bus.writes);
 std::cout<<"PASS "<<shown<<" frame(s), "<<issued<<" gesture(s)\n";
 cal=true;
}
static void finishShow(){
 for(int k=0;k<15000&&mode==Playing;k++){if(k%100==0)send("RS2 PING\n");else loop();}
 idle();
}
static unsigned occurrences(const string &token){
 unsigned n=0;
 for(size_t pos=0;(pos=Serial.out.find(token,pos))!=string::npos;pos+=token.size())++n;
 return n;
}
// At a healthy resting floor, only down may be skipped. No fake motion receipt.
static unsigned floorTest(const string &data){
 Movie parsed;
 const auto *start=reinterpret_cast<const uint8_t*>(data.data());
 assert(parsed.parse(start,data.size()));
 string still=data;still[6]=0;
 unsigned down=0;
 for(unsigned j=0;j<parsed.count;j++){
  if(parsed.frame[j][3]==2)++down;
  still[parsed.frame[j]-start+3]=0;
 }
 for(int pitch:{510,511,512}){
  resetPose();head.bus.position[2]=pitch;
  load(data);send("RS2 GO\n");assert(mode==Playing);
  finishShow();
  unsigned expected=pitch<512?down:0;
  assert(shown==movie.count&&issued+skipped==movie.moves&&skipped==expected&&partial==0);
  assert(occurrences("RS2 SKIP 2 LOWER_LIMIT\n")==expected&&occurrences("RS2 SKIP ")==expected);
  string counts="RS2 DONE "+std::to_string(movie.count)+" "+std::to_string(movie.moves-expected)+" 0";
  if(expected)counts+=" "+std::to_string(expected);
  assert(occurrences(counts+"\n")==1);
  assert(head.bus.position[2]==pitch);
  if(expected)assert(occurrences("RS2 STEP 1 ")==0);
 }
 int writes=head.bus.writes;
 cal=false;load(still);send("RS2 GO\n");finishShow();
 assert(occurrences("RS2 DONE ")==1&&head.bus.writes==writes&&skipped==0);
 cal=true;resetPose();
 return down;
}
static void floorFaults(string data){
 data[11]=2; // One downward cue on the first frame.
 for(int scenario=0;scenario<10;scenario++){
  resetPose();head.bus.position[2]=510;
  load(data);send("RS2 GO\n");assert(mode==Playing);
  int writes=head.bus.writes,caps=head.bus.capWrites,torque=head.bus.torqueWrites;
  switch(scenario){
   case 1:head.bus.position[2]=509;break; // Outside the permitted range.
   case 2:head.bus.position[2]=-1;break;
   case 3:head.bus.bad=true;break;
   case 4:head.bus.missing=1;break; // Yaw recheck failed.
   case 5:head.bus.load=900;break;
   case 6:head.bus.temp=51;break;
   case 7:buttonDown=true;break;
   case 8:head.bus.inMotion=true;break;
   case 9:head.bus.position[1]=610;break;
  }
  loop();
  if(scenario==0){
   assert(mode==Playing&&M5.Speaker.isPlaying(7)&&lamp.lit&&skipped==1&&issued==0);
   finishShow();
   assert(occurrences("RS2 DONE 30 0 0 1\n")==1&&occurrences("RS2 STEP ")==0);
  }else{
   idle();
   assert(!occurrences("RS2 SKIP ")&&!occurrences("RS2 DONE "));
   assert(occurrences(scenario==7?"RS2 STOPPED":"RS2 ERROR ")==1);
  }
  assert(writes==head.bus.writes&&caps==head.bus.capWrites&&torque==head.bus.torqueWrites);
  head.bus.inMotion=head.bus.bad=buttonDown=false;head.bus.load=0;head.bus.temp=21;
 }
 resetPose();
}
static void guards(){
 int handle=0;
 assert(nvs_open("test",1,&handle)==ESP_ERR_NVS_READ_ONLY);
 assert(nvs_open("test",NVS_READONLY,&handle)==ESP_OK);
 assert(__wrap_esp_partition_write(nullptr,0,nullptr,1)==ESP_ERR_NOT_SUPPORTED);
 assert(__wrap_esp_partition_write_raw(nullptr,0,nullptr,1)==ESP_ERR_NOT_SUPPORTED);
 assert(__wrap_esp_partition_erase_range(nullptr,0,1)==ESP_ERR_NOT_SUPPORTED);
 assert(verifyRollbackLater());
 M5.board=10;setup();assert(!healthy);send("RS2 PROBE\n");assert(Serial.out=="RS2 ERROR BUSY\n");
 M5.board=27;setup();assert(healthy);idle();
 string hash;for(int i=0;i<32;i++)hash+="ab";
 for(unsigned i=0;i<2;i++){
  slot.address=i?0x510000:0x20000;slot.subtype=16+i;Serial.out.clear();send("RS2 PROBE\n");
  assert(Serial.out=="RS2 K151 V1 IDLE "+string(i?"00510000":"00020000")+" 000102030405 "+hash+"\n");
 }
 goodHash=false;Serial.out.clear();send("RS2 PROBE\n");assert(Serial.out=="RS2 ERROR PROBE\n");goodHash=true;
 slot.subtype=16;Serial.out.clear();send("RS2 PROBE\n");assert(Serial.out=="RS2 ERROR PROBE\n");
 slot.address=0x20000;idle();
}
static void interruptions(const string &data){
 load(data);Serial.out.clear();send("RS2 PROBE\n");assert(Serial.out=="RS2 ERROR BUSY\n"&&mode==Ready);
 send("RS2 STOP\n");idle();
 cal=false;load(data);send("RS2 GO\n");idle();assert(!head.bus.writes);cal=true;
 goodAmp=false;load(data);send("RS2 GO\n");idle();assert(Serial.out.find("ERROR AMP")!=string::npos);goodAmp=true;
 head.bus.temp=51;load(data);send("RS2 GO\n");idle();assert(!head.bus.writes);head.bus.temp=21;
 load(data);send("RS2 GO\nRS2 STOP\n");idle();assert(!head.bus.writes);
 load(data);send("RS2 GO\n");send("RS2 STOP\n");idle();assert(!head.bus.writes);
 load(data);send("RS2 GO\n");assert(mode==Playing);delay(1300);loop();idle();assert(Serial.out.find("HEARTBEAT")!=string::npos);
 load(data);send("RS2 GO\n");assert(mode==Playing);loop();assert(head.axis);
 buttonDown=true;loop();idle();buttonDown=false;
 assert(!head.bus.torque[1]&&!head.bus.torque[2]);resetPose();
 load(data);delay(120010);loop();idle();assert(Serial.out.find("EXPIRED")!=string::npos);
 send("RS2 LOAD 10000 1234\n");send("part");delay(2600);loop();idle();assert(Serial.out.find("UPLOAD")!=string::npos);
 send("RS2 GO\n");idle();
}
// Reuse the generated 30-frame clip with a single yaw cue on its first frame.
// NVS returns 500 for both axes. The pitch origin includes a 10-tick offset.
static void yawRetakes(string data){
 auto& bus=head.bus;
 auto place=[&](int dx){
  resetPose();bus.position[1]=500+dx;bus.position[2]=510;
 };
 auto play=[&](int cue){
  data[11]=char(cue);
  const int x=bus.position[1],anchor=std::clamp(x,476,524);
  const unsigned base=head.seq,legs=cue==6?3:2;
  load(data);send("RS2 GO\n");assert(mode==Playing);
  assert(occurrences("RS2 CHECK START "+std::to_string(x-500)+" 0 "+
                     std::to_string(anchor-500)+"\n")==1);
  finishShow();
  assert(occurrences("RS2 DONE 30 1 0\n")==1 && occurrences("RS2 STEP ")==legs);
  assert(head.seq==base+legs && !bus.torque[1] && !bus.torque[2]);
  for(unsigned i=0;i<legs;i++){
   const auto& leg=head.log[(base+i)%32];
   assert(leg.id==1 && leg.op==cue-1 && leg.reason==1 && abs(leg.goal-500)<=40);
   if(i==0){
    assert(leg.begin==x && abs(leg.goal-x)<=16);
    if(cue==3)assert(leg.goal>x);
    if(cue==4)assert(leg.goal<x);
   }
   if(i+1==legs)assert(leg.goal==anchor);
  }
  assert(abs(bus.position[1]-anchor)<=bus.yawShort && bus.position[2]==510);
 };
 for(int sign:{-1,1}){
  for(int distance:{0,24,25,31,32}){
   for(int cue:{3,4,6}){place(sign*distance);play(cue);}
  }
  // Carry the previous resting position through 20 manual starts. Vary the
  // simulated undershoot without resetting the pose or issuing a recenter.
  place(sign*32);
  for(int i=0;i<20;i++){bus.yawShort=i%5;play(6);}
  bus.yawShort=0;
  // Check both an invalid starting position and drift after preflight.
  for(bool drift:{false,true}){
   place(sign*(drift?32:33));
   const int writes=bus.writes,caps=bus.capWrites,torque=bus.torqueWrites;
   const unsigned base=head.seq;
   load(data);send("RS2 GO\n");
   if(drift){
    assert(mode==Playing);bus.position[1]=500+sign*33;loop();
    assert(occurrences("RS2 ERROR RANGE ")==1);
   }else{
    assert(!occurrences("RS2 PLAYING") && occurrences("RS2 ERROR POSE 0 0 0\n")==1);
    assert(occurrences("RS2 CHECK OFFSET "+std::to_string(sign*33)+" 0\n")==1);
   }
   idle();
   assert(!occurrences("RS2 DONE ") && !occurrences("RS2 STEP ") && head.seq==base);
   assert(bus.writes==writes && bus.capWrites==caps && bus.torqueWrites==torque);
  }
 }
 resetPose();
 std::cout<<"PASS yaw limits, 20 consecutive retakes on each side, no writes outside limits\n";
}
int main(int argc,char**argv){
 assert(argc>=5);guards();
 unsigned floorSkips=0;
 for(int j=1;j<argc;j++){
  std::ifstream input(argv[j],std::ios::binary);
  string data{std::istreambuf_iterator<char>(input),{}};
  assert(data.size()>=20);Movie m;auto ptr=(const uint8_t*)data.data();
  assert(m.parse(ptr,data.size()));assert(!m.parse(ptr,data.size()-1));assert(!m.parse(ptr,9));
  for(int q:{0,5,6,8,11,19}){string wrong=data;wrong[q]=char(255);assert(!m.parse((const uint8_t*)wrong.data(),wrong.size()));}
  load(data,false);load(data);send("RS2 STOP\n");idle();
  if(j==1){interruptions(data);floorFaults(data);yawRetakes(data);}
  complete(data);
  unsigned down=floorTest(data);if(j>4)floorSkips+=down;
 }
 if(argc>5)std::cout<<"All "<<argc-5<<" additional clips completed at pitch floor ("<<floorSkips
                     <<" down cues skipped), +1, +2 and with head movement off.\n";
 free(pixels);std::cout<<"PASS RS2 host loop, mock I/O, guards, CRC, touch, STOP, watchdog, expiry and both probes\n";
}
