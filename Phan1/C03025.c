#include <stdio.h>
#include <stdlib.h>
static int isp(long long n){
    if(n<2) return 0;
    long long d[]={2,3,5,7};
    int i;
    for(i=0;i<4;i++){ if(n%(d[i])) continue; return n==d[i]; }
    long long s=n-1; int r=0;
    while(!(s&1)){ s>>=1; r++; }
    for(i=0;i<4;i++){
        long long a=d[i],x=1,b=s;
        while(b){ if(b&1) x=(long long)((__int128)x*a%n); a=(long long)((__int128)a*a%n); b>>=1; }
        if(x==1||x==n-1) continue;
        int ok=0,k;
        for(k=0;k<r-1;k++){ x=(long long)((__int128)x*x%n); if(x==n-1){ ok=1; break; } }
        if(!ok) return 0;
    }
    return 1;
}
static int ds(long long n){ int s=0; while(n){ s+=n%10; n/=10; } return s; }
static long long v[400000];
static int cnt=0;
static void gen(long long cur,int len,int maxlen){
    if(len>0){
        int s=ds(cur);
        if(isp(s)&&isp(cur)) v[cnt++]=cur;
    }
    if(len==maxlen) return;
    int d[]={2,3,5,7},i;
    for(i=0;i<4;i++) gen(cur*10+d[i],len+1,maxlen);
}
static int cmp(const void*a,const void*b){
    long long x=*(long long*)a,y=*(long long*)b;
    return x<y?-1:(x>y?1:0);
}
int main(void){
    gen(0,0,9);
    qsort(v,cnt,sizeof(long long),cmp);
    int t;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        long long a,b,tmp;
        scanf("%lld %lld",&a,&b);
        if(a>b){ tmp=a; a=b; b=tmp; }
        int lo=0,hi=cnt,mid;
        while(lo<hi){ mid=(lo+hi)/2; if(v[mid]<a) lo=mid+1; else hi=mid; }
        int st=lo; hi=cnt;
        while(lo<hi){ mid=(lo+hi)/2; if(v[mid]<=b) lo=mid+1; else hi=mid; }
        printf("%d\n",lo-st);
    }
    return 0;
}
