#pragma once
#include <stdint.h>
#include <stddef.h>
namespace rs2 {
constexpr size_t CAP=4*1024*1024, STEP=2048;
inline uint32_t u32(const uint8_t *p){return p[0]|(p[1]<<8)|(p[2]<<16)|(uint32_t(p[3])<<24);}
inline uint16_t u16(const uint8_t *p){return p[0]|(p[1]<<8);}
inline uint32_t crc32(const uint8_t* p,size_t n){
 uint32_t c=~0u;
 while(n--){c^=*p++;for(int i=0;i<8;++i)c=(c>>1)^((c&1)?0xedb88320u:0u);}
 return ~c;
}
// LE RGB565 spans cover every pixel in frame zero. Subsequent frames are deltas.
struct Movie {
 const uint8_t *frame[400]={}; const int16_t *pcm=nullptr;
 unsigned count=0,moves=0;
 bool parse(const uint8_t* p,size_t size){
  count=moves=0;pcm=nullptr;
  if(!p||size<8||size>CAP||u32(p)!=0x32535652u||u16(p+6)>1)return false;
  unsigned n=u16(p+4),enable=u16(p+6);
  if(n<1||n>400||size<8+n*3200)return false;
  auto end=p+size-n*3200;p+=8;
  int last=-20;
  for(unsigned j=0;j<n;++j){
   if(end-p<8)return false;
   frame[j]=p;
   if(p[0]>152||p[1]>152||p[2]>152||p[3]>6)return false;
   if(p[3]){
    if(!enable||int(j)-last<20||j+18>n)return false;
    ++moves;last=j;
   }
   unsigned runs=u32(p+4),next=0;p+=8;
   if(runs>12000)return false;
   while(runs--){
    if(end-p<6)return false;
    unsigned offset=u32(p),len=u16(p+4);p+=6;
    if(offset<next||(!j&&offset!=next)||!len||offset>=76800||len>76800-offset||end-p<2*len)return false;
    p+=len*2;next=offset+len;
   }
   if(!j&&next!=76800)return false;
  }
  if(p!=end)return false;
  count=n;pcm=reinterpret_cast<const int16_t*>(p);return true;
 }
};
}
