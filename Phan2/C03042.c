#include <stdio.h>
static long long gen[1100];
int main(void){
    int k=0;
    for(int mask=1;mask<1024;mask++){
        long long v=0;
        for(int d=9;d>=0;d--) if(mask&(1<<d)) v=v*10+d;
        gen[k++]=v;
    }
    for(int i=0;i<k;i++) for(int j=i+1;j<k;j++) if(gen[j]<gen[i]){ long long t=gen[i]; gen[i]=gen[j]; gen[j]=t; }
    int t;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        long long a,b,c=0;
        scanf("%lld %lld",&a,&b);
        if(a>b){ long long z=a; a=b; b=z; }
        for(int i=0;i<k;i++) if(gen[i]>=a&&gen[i]<=b) c++;
        printf("%lld\n",c);
    }
    return 0;
}
