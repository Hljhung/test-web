#include <stdio.h>
int main(void){
    long long a,b,t;
    long long p[]={6,28,496,8128,33550336,8589869056LL};
    int i,f=1;
    if(scanf("%lld %lld",&a,&b)!=2) return 0;
    if(a>b){ t=a; a=b; b=t; }
    for(i=0;i<6;i++){
        if(p[i]<a||p[i]>b) continue;
        if(!f) printf(" ");
        printf("%lld",p[i]);
        f=0;
    }
    printf("\n");
    return 0;
}
