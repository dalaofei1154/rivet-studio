// USB playback. No autoplay, persistent clips, camera, Wi-Fi or microphone.
#include <Arduino.h>
#include <M5Unified.hpp>
#include <M5StackChan.h>
#include <drivers/PY32IOExpander/PY32IOExpander.hpp>
#include <nvs.h>
#include <esp_mac.h>
#include <esp_ota_ops.h>
#include <esp_partition.h>
#include <algorithm>
#include "format.h"
#include "amp.h"
#if !defined(M5GFX_AUTODETECT_TEST_CORES3_NO_CAMERA) || !PY32IOEXPANDER_STATUS_API
#error Build with the documented CoreS3 flags and M5StackChan BSP
#endif
static m5::PY32IOExpander_Class lamp;
static bool leds=false;
#include "motor.h"
using namespace rs2;
static Movie movie;
static uint8_t *buf=nullptr;
static uint16_t *pixels=nullptr;
enum Mode {Idle,Loading,Ready,Playing};
static Mode mode=Idle;
static uint32_t total=0,used=0,digest=0,tick=0,started=0,seq=0;
static unsigned shown=0,issued=0,partial=0,skipped=0;
static bool healthy=false;
static void light(int r,int g,int b){
 if(!leds)return;
 for(int i=0;i<12;++i)lamp.setLedColor(i,r,g,b);
 lamp.refreshLeds();
}
static bool touched(){
 M5.Touch.update(millis());
 for(unsigned i=0;i<M5.Touch.getCount();++i)if(M5.Touch.getDetail(i).isPressed())return true;
 return false;
}
// Optional one-line diagnostic, emitted only after the existing stop and cleanup.
// Keep the final V1 receipt intact for clients that do not parse CHECK.
static void finish(const char *why,const char *failedCheck=nullptr){
 if(head.powered||head.armed)head.cut();
 if(head.powered||head.fault==6){healthy=false;why="ERROR POWER";}
 light(0,0,0);
 if(mode==Playing){M5.Speaker.stop(7);M5.Speaker.end();}
 if(buf){memset(buf,0,total);free(buf);buf=nullptr;}
 mode=Idle;total=used=0;
 if(failedCheck&&!strcmp(why,"ERROR POSE")){
  if(!strcmp(failedCheck,"ARM")){
   // Raw readings, not converted to physical units. -1 denotes unavailable.
   Serial.printf("RS2 CHECK ARM %d %d",head.fault,head.which);
   for(int i:{1,2}){
    const auto& d=head.diag[i];
    Serial.printf(" %d %d %d %d %d %d %d %d %d %d",d.reason,d.comm,d.reg,d.mv,d.velocity,
                  d.torque,d.volts,d.temp,d.peak,d.status);
   }
   Serial.println("");
  }else if(!strcmp(failedCheck,"OFFSET")){
   Serial.printf("RS2 CHECK OFFSET %d %d\n",head.pos[1]-head.home[1],head.pos[2]-head.home[2]);
  }else Serial.printf("RS2 CHECK %s\n",failedCheck);
 }
 if(skipped&&!strcmp(why,"DONE"))Serial.printf("RS2 DONE %u %u %u %u\n",shown,issued,partial,skipped);
 else Serial.printf("RS2 %s %u %u %u\n",why,shown,issued,partial);
}
static bool readZeros(){
 nvs_handle_t h;
 if(nvs_open("servo",NVS_READONLY,&h)!=ESP_OK)return false;
 int32_t x=0,y=0;
 bool ok=nvs_get_i32(h,"zero_pos_1",&x)==ESP_OK&&nvs_get_i32(h,"zero_pos_2",&y)==ESP_OK;
 nvs_close(h);
 if(!ok||x<80||x>940||y<30||y>930)return false;
 head.home[1]=x;head.home[2]=y+10;return true;
}
static const char* prepareMotion(){
 if(!readZeros())return "CAL";
 if(!head.arm())return "ARM";
 int x=head.pos[1],y=head.pos[2];
 if(abs(x-head.home[1])>Head::YawRest||abs(y-head.home[2])>18||y<head.home[2]-2)return "OFFSET";
 // Anchor returns inside the old centre band to prevent accumulated drift.
 head.centre[1]=head.yawReference(x);head.centre[2]=std::max(y,head.home[2]);return nullptr;
}
static void render(unsigned j){
 auto p=movie.frame[j];light(p[0],p[1],p[2]);
 unsigned runs=rs2::u32(p+4);p+=8;
 if(!runs)return;
 int lo=240,hi=-1;
 while(runs--){
  unsigned off=rs2::u32(p),len=rs2::u16(p+4);p+=6;
  memcpy(pixels+off,p,len*2);p+=len*2;
  lo=std::min(lo,int(off/320));hi=std::max(hi,int((off+len-1)/320));
 }
 M5.Display.pushImage(0,lo,320,hi-lo+1,(const lgfx::rgb565_t*)(pixels+lo*320));
}
static void launch(){
 if(touched()){finish("ERROR POSE","TOUCH_BEFORE");return;}
 if(movie.moves){
  const auto *failure=prepareMotion();
  if(failure){finish("ERROR POSE",failure);return;}
 }
 if(touched()){finish("ERROR POSE","TOUCH_AFTER");return;}
 // No host traffic is due between GO and PLAYING. A cancellation can arrive
 // while the powered servos are being checked, before any position request.
 if(Serial.available()){finish("STOPPED");return;}
 if(movie.moves)Serial.printf("RS2 CHECK START %d %d %d\n",head.pos[1]-head.home[1],
                               head.pos[2]-head.home[2],head.centre[1]-head.home[1]);
 if(!M5.Speaker.begin()||!amplifierReady()){M5.Speaker.end();finish("ERROR AMP");return;}
 M5.Speaker.setVolume(74);M5.Speaker.setChannelVolume(7,255);
 seq=head.seq;shown=issued=partial=skipped=0;mode=Playing;
 render(0);
 if(touched()||!M5.Speaker.playRaw(movie.pcm,movie.count*1600,16000,false,1,7)){finish("ERROR AUDIO");return;}
 started=tick=head.lastHost=millis();
 Serial.println("RS2 PLAYING");
}
static void advanceShow(){
 uint32_t now=millis(),age=now-started;
 if(now-tick>1200){finish("ERROR HEARTBEAT");return;}
 if(movie.moves){
  head.tick(now);
  if(!head.armed||head.fault||!head.powered){finish("ERROR FEEDBACK");return;}
  while(seq<head.seq){
   auto v=head.log[seq++%32];
   Serial.printf("RS2 STEP %d %d %d %d %d\n",v.op,v.begin,v.rest,v.reason,v.peak);
   if(v.reason==2||v.reason==9)++partial;
   else if(v.reason!=1){finish("ERROR MOTION");return;}
  }
 }
 if(shown<movie.count&&age>=shown*100){
  if(age>shown*100+150){finish("ERROR LATE");return;}
  unsigned op=movie.frame[shown][3];
  if(shown)render(shown);
  if(op){
   if(touched()){finish("STOPPED");return;}
   if(head.axis||abs(head.pos[1]-head.home[1])>48||abs(head.pos[2]-head.home[2])>36){
    finish("ERROR RANGE");return;
   }
   auto result=head.start(op-1,5,0,55);
   if(result==Head::Start::AtPitchFloor){
    if(touched()){finish("STOPPED");return;}
    Serial.println("RS2 SKIP 2 LOWER_LIMIT");++skipped;
   }else if(result==Head::Start::Issued&&head.axis)++issued;
   else{finish(head.fault?"ERROR FEEDBACK":"ERROR RANGE");return;}
  }
  ++shown;
 }
 if(age>160&&age+150<movie.count*100&&!M5.Speaker.isPlaying(7)){finish("ERROR SHORT_AUDIO");return;}
 if(age>movie.count*100+700){finish("ERROR TIMEOUT");return;}
 if(age>=movie.count*100&&!M5.Speaker.isPlaying(7)&&!head.axis)
  finish(shown==movie.count&&issued+skipped==movie.moves?"DONE":"ERROR INCOMPLETE");
}
// Maintenance only. Never volunteer the device ID in a normal player handshake.
static bool probe(){
 const auto *slot=esp_ota_get_running_partition();
 if(!slot || slot->type!=ESP_PARTITION_TYPE_APP || slot->size!=0x4f0000 ||
    !((slot->address==0x20000 && slot->subtype==ESP_PARTITION_SUBTYPE_APP_OTA_0) ||
      (slot->address==0x510000 && slot->subtype==ESP_PARTITION_SUBTYPE_APP_OTA_1)))return false;
 uint8_t id[6]{}, hash[32]{};
 if(esp_efuse_mac_get_default(id)!=ESP_OK || esp_partition_get_sha256(slot,hash)!=ESP_OK)return false;
 auto hex=[](char *out,const uint8_t *p,size_t n){
  constexpr char digits[]="0123456789abcdef";
  while(n--){*out++=digits[*p>>4];*out++=digits[*p++&15];}
  *out=0;
 };
 char device[13], digestHex[65];
 hex(device,id,sizeof(id)); hex(digestHex,hash,sizeof(hash));
 Serial.printf("RS2 K151 V1 IDLE %08lx %s %s\n",static_cast<unsigned long>(slot->address),device,digestHex);
 return true;
}
static void command(const char *s){
 if(!strcmp(s,"RS2 HELLO")){Serial.println(healthy&&mode==Idle?"RS2 K151 V1":"RS2 ERROR BUSY");return;}
 if(!strcmp(s,"RS2 PROBE")){
  if(!healthy||mode!=Idle||head.powered||head.armed)Serial.println("RS2 ERROR BUSY");
  else if(!probe())Serial.println("RS2 ERROR PROBE");
  return;
 }
 if(!strcmp(s,"RS2 STOP")){finish("STOPPED");return;}
 if(!healthy)return;
 if(!strcmp(s,"RS2 PING")){if(mode==Playing)tick=head.lastHost=millis();return;}
 if(!strcmp(s,"RS2 GO")&&mode==Ready){launch();return;}
 unsigned bytes,crc;char tail;
 if(mode==Idle&&sscanf(s,"RS2 LOAD %u %x%c",&bytes,&crc,&tail)==2&&bytes>=8&&bytes<=CAP){
  buf=(uint8_t*)ps_malloc(bytes);
  if(!buf){finish("ERROR MEMORY");return;}
  total=bytes;used=0;shown=issued=partial=skipped=0;digest=crc;tick=millis();mode=Loading;
  Serial.println("RS2 ACK 0");return;
 }
 if(mode!=Idle)finish("ERROR STATE");
}
void setup(){
 auto cfg=M5.config();cfg.internal_mic=false;cfg.internal_spk=true;
 cfg.internal_imu=false;cfg.internal_rtc=false;
 M5.begin(cfg);Serial.setRxBufferSize(4096);Serial.begin(115200);
 M5.Display.setBrightness(100);M5.Display.fillScreen(0);
 M5.Display.setTextSize(2);M5.Display.setCursor(24,98);M5.Display.print("Rivet Studio / RS2 D2");
 delay(350);
 if(M5.getBoard()!=lgfx::board_M5StackChan||!psramFound()||!M5.Touch.isEnabled()||M5.Display.width()!=320||M5.Display.height()!=240)return;
 if(!lamp.begin()||!lamp.digitalWrite(0,false)||!lamp.setDirection(0,true)||
    !lamp.setDirection(13,true)||!lamp.setPullMode(13,m5::PY32IOExpander_Class::pull_up))return;
 lamp.setDriveMode(13,false);lamp.setLedCount(12);leds=true;light(0,0,0);
 pixels=(uint16_t*)ps_malloc(153600);healthy=pixels!=nullptr;
}
void loop(){
 static char line[80];static unsigned at=0;
 if(mode!=Idle&&touched()){finish("STOPPED");return;}
 bool wasPlaying=mode==Playing;
 if(wasPlaying && millis()-tick>1200){finish("ERROR HEARTBEAT");return;}
 if(mode==Loading){
  if(millis()-tick>2500){finish("ERROR UPLOAD");return;}
  unsigned want=std::min<unsigned>(total-used,STEP-used%STEP);
  int avail=Serial.available();
  if(avail>0){
   size_t n=Serial.read(buf+used,std::min(want,(unsigned)avail));used+=n;
   tick=millis();
   if(used==total){
    if(crc32(buf,total)!=digest||!movie.parse(buf,total)){finish("ERROR DATA");return;}
    mode=Ready;tick=millis();Serial.printf("RS2 READY %u %u\n",movie.count,movie.moves);
   }else if(n&&used%STEP==0)Serial.printf("RS2 ACK %u\n",used);
  }
 }else{
  if(mode==Ready&&millis()-tick>120000){finish("ERROR EXPIRED");return;}
  for(int j=0;j<128&&Serial.available();++j){
   int x=Serial.read();if(x<0)break;
   if(x=='\n'){line[at]=0;at=0;command(line);break;}
   if(x!='\r'){if(at<sizeof(line)-1)line[at++]=char(x);else at=0;}
  }
 }
 // Service queued STOP before dispatching the next frame or gesture.
 if(wasPlaying&&mode==Playing)advanceShow();
 delay(mode==Loading?1:3);
}
