#include <stdio.h>

static unsigned long long gcd(unsigned long long a,unsigned long long b){
    while(b){ unsigned long long t=a%b; a=b; b=t; }
    return a;
}

int main(void){
    int t;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        unsigned long long a,b,g;
        if(scanf("%llu %llu",&a,&b)!=2) break;
        g=gcd(a,b);
        printf("%llu %llu\n",a/g*b,g);
    }
    return 0;
}