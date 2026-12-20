#define NATIVE 1
#include "../src/core.h"
#include "../src/scene.h"
int main(){ buildScene(); 
  static u32 vm[MAT_COUNT], tm[MAT_COUNT];
  for(u32 o=0;o<S.obj.n;o++){ Obj&b=S.obj[o]; u8 m=S.tmat[b.t0]; vm[m]+=b.v1-b.v0; tm[m]+=b.t1-b.t0; }
  const char* nm[]={"none","wood","wooddark","velvet","curtain","brass","cloth","napkin","porcelain","carpet","parquet","ceiling","glass","window","stained","lampshade","silver","paper","flame","tea","wall","leather","mirror","chessL","chessD","gold","wax","wine","bulb","book","leaf","berry","black","board","letter","watch","seal","ink"};
  for(int i=0;i<MAT_COUNT;i++) if(vm[i]) printf("%-10s verts %7u tris %7u\n", nm[i], vm[i], tm[i]);
  
  // aggregate by (material, vertex-count) signature
  struct E{u8 m; u32 v; u32 c; }; static E e[4096]; int ne=0;
  for(u32 o=0;o<S.obj.n;o++){ Obj&b=S.obj[o]; u8 m=S.tmat[b.t0]; u32 v=b.v1-b.v0; int k=-1; for(int i=0;i<ne;i++) if(e[i].m==m&&e[i].v==v){k=i;break;} if(k<0){e[ne]={m,v,0};k=ne++;} e[k].c++; }
  for(int i=0;i<ne;i++) for(int j=i+1;j<ne;j++) if(e[j].v*e[j].c>e[i].v*e[i].c){E t=e[i];e[i]=e[j];e[j]=t;}
  for(int i=0;i<25&&i<ne;i++) printf("  %-10s x%-4u verts each %6u total %7u\n", nm[e[i].m], e[i].c, e[i].v, e[i].v*e[i].c);
  printf("total verts %u tris %u lights %u steam %u\n", S.v.n, S.nTri(), S.lights.n, g_steam.n);
}
