#include <stdio.h>

/* Bounds are not stated, so work on digits instead of reversing an integer
   (reversal would overflow for large values). */
static int pal(long long x){
    int d[24],n=0,i;
    while(x){ d[n++]=(int)(x%10); x/=10; }
    for(i=0;i<n/2;i++) if(d[i]!=d[n-1-i]) return 0;
    return 1;
}

int main(void){
    long long a,b,t,i;
    int f=1;
    if(scanf("%lld %lld",&a,&b)!=2) return 0;
    if(a>b){ t=a; a=b; b=t; }
    for(i=a;i<=b;i++){
        if(!pal(i)) continue;
        long long x=i; int sum=0,six=0;
        while(x){ int dg=(int)(x%10); sum+=dg; if(dg==6) six=1; x/=10; }
        if(!six||sum%10!=8) continue;
        if(!f) printf(" ");
        printf("%lld",i);
        f=0;
    }
    printf("\n");
    return 0;
}