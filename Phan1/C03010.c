#include <stdio.h>
int main(void){
    long long n;
    long long p[]={1,2,145,40585};
    int i,f=1;
    if(scanf("%lld",&n)!=1) return 0;
    for(i=0;i<4;i++){
        if(p[i]>=n) break;
        if(!f) printf(" ");
        printf("%lld",p[i]);
        f=0;
    }
    printf("\n");
    return 0;
}
