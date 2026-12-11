#include <stdio.h>
#include <stdlib.h>

/* The statement gives no bound on a,b, so cover three regimes:
   small values -> sieve + prefix counts, O(1) per query;
   large values -> DFS over digits {2,3,5,7} (any qualifying number must be
   built only from those digits) with deterministic Miller-Rabin, then sort
   once and binary search. */
#define SIEVE_CAP 20000000LL

static int isp(long long n){
    if(n<2) return 0;
    long long d[]={2,3,5,7,11,13,17,19,23,29,31,37};
    int i;
    for(i=0;i<12;i++) if(n%d[i]==0) return n==d[i];
    long long s=n-1; int r=0;
    while(!(s&1)){ s>>=1; r++; }
    for(i=0;i<9;i++){
        long long a=d[i]%n,x=1,b=s;
        if(a==0) continue;
        while(b){ if(b&1) x=(long long)((__int128)x*a%n); a=(long long)((__int128)a*a%n); b>>=1; }
        if(x==1||x==n-1) continue;
        { int ok=0,k;
          for(k=0;k<r-1;k++){ x=(long long)((__int128)x*x%n); if(x==n-1){ ok=1; break; } }
          if(!ok) return 0; }
    }
    return 1;
}

static long long qa[128],qb[128],res[128];
static long long *good; static int ng,cap;

static void push(long long v){
    if(ng==cap){ cap=cap?cap*2:1024; good=(long long*)realloc(good,(size_t)cap*sizeof(long long)); }
    good[ng++]=v;
}

static void dfs(long long cur,int len,int maxlen,long long hi){
    if(len>0&&cur<=hi&&isp(cur)) push(cur);
    if(len==maxlen) return;
    { int d[]={2,3,5,7},i;
      for(i=0;i<4;i++){
          long long nx=cur*10+d[i];
          if(nx>hi) continue;
          dfs(nx,len+1,maxlen,hi);
      } }
}

static int cmp(const void*a,const void*b){
    long long x=*(const long long*)a,y=*(const long long*)b;
    return x<y?-1:(x>y?1:0);
}

int main(void){
    int t,i;
    if(scanf("%d",&t)!=1) return 0;
    if(t>100) t=100;
    long long maxb=0;
    for(i=0;i<t;i++){
        long long a,b,tmp;
        if(scanf("%lld %lld",&a,&b)!=2){ t=i; break; }
        if(a>b){ tmp=a; a=b; b=tmp; }
        qa[i]=a; qb[i]=b;
        if(b>maxb) maxb=b;
    }
    if(t==0) return 0;

    if(maxb<=SIEVE_CAP){
        long long lim=maxb+1,k,pre=0;
        int *pre2=(int*)malloc((size_t)lim*sizeof(int));
        char *comp=(char*)calloc((size_t)lim,1);
        if(!pre2||!comp) return 0;
        comp[0]=1; if(lim>1) comp[1]=1;
        for(k=2;k*k<lim;k++)
            if(!comp[k]){ long long m; for(m=k*k;m<lim;m+=k) comp[m]=1; }
        for(k=0;k<lim;k++){
            if(!comp[k]&&k>0){
                long long x=k; int ok=1;
                while(x){ int dg=(int)(x%10); if(dg!=2&&dg!=3&&dg!=5&&dg!=7){ ok=0; break; } x/=10; }
                if(ok) pre++;
            }
            pre2[k]=(int)pre;
        }
        for(i=0;i<t;i++) res[i]=(long long)pre2[qb[i]]-(qa[i]>0?pre2[qa[i]-1]:0);
        free(pre2); free(comp);
    }else{
        int dl=0; long long x=maxb;
        while(x){ dl++; x/=10; }
        if(dl>10) dl=10;
        dfs(0,0,dl,maxb);
        qsort(good,(size_t)ng,sizeof(long long),cmp);
        for(i=0;i<t;i++){
            int lo=0,hi=ng,mid;
            while(lo<hi){ mid=(lo+hi)/2; if(good[mid]<qa[i]) lo=mid+1; else hi=mid; }
            int st=lo; lo=0; hi=ng;
            while(lo<hi){ mid=(lo+hi)/2; if(good[mid]<=qb[i]) lo=mid+1; else hi=mid; }
            res[i]=(long long)(lo-st);
        }
    }
    for(i=0;i<t;i++) printf("%lld\n",res[i]);
    return 0;
}