#include <stdio.h>

typedef unsigned long long u64;

static u64 mulmod(u64 a,u64 b,u64 m){ return (u64)((unsigned __int128)a*b%m); }

static u64 powmod(u64 a,u64 e,u64 m){
    u64 r=1; a%=m;
    while(e){ if(e&1) r=mulmod(r,a,m); a=mulmod(a,a,m); e>>=1; }
    return r;
}

static int isp(u64 n){
    if(n<2) return 0;
    u64 sm[]={2,3,5,7,11,13,17,19,23,29,31,37};
    int i;
    for(i=0;i<12;i++){ if(n%sm[i]==0) return n==sm[i]; }
    u64 d=n-1; int s=0;
    while(!(d&1)){ d>>=1; s++; }
    for(i=0;i<12;i++){
        u64 x=powmod(sm[i],d,n);
        if(x==1||x==n-1) continue;
        int ok=0,k;
        for(k=0;k<s-1;k++){ x=mulmod(x,x,n); if(x==n-1){ ok=1; break; } }
        if(!ok) return 0;
    }
    return 1;
}

static u64 gcd(u64 a,u64 b){ while(b){ u64 t=a%b; a=b; b=t; } return a; }

static u64 pollard(u64 n){
    if(!(n&1)) return 2;
    u64 c;
    for(c=1;;c++){
        u64 x=2,y=2,d=1;
        while(d==1){
            x=(mulmod(x,x,n)+c)%n;
            y=(mulmod(y,y,n)+c)%n;
            y=(mulmod(y,y,n)+c)%n;
            d=gcd(x>y?x-y:y-x,n);
        }
        if(d!=n) return d;
    }
}

static void fac(u64 n,u64 *best){
    if(n<=1) return;
    if(isp(n)){ if(n>*best) *best=n; return; }
    u64 d=pollard(n);
    fac(d,best);
    fac(n/d,best);
}

int main(void){
    int t;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        u64 n,best=1;
        if(scanf("%llu",&n)!=1) break;
        if(n<2){ printf("0\n"); continue; }
        fac(n,&best);
        printf("%llu\n",best);
    }
    return 0;
}