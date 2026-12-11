#include <stdio.h>
int main(void){
    long long n;
    long long p[]={6,28,496,8128,33550336,8589869056LL};
    int i,f=1;
    if(scanf("%lld",&n)!=1) return 0;
    for(i=0;i<6;i++){
        if(p[i]>=n) break;
        if(!f) printf(" ");
        printf("%lld",p[i]);
        f=0;
    }
    printf("\n");
    return 0;
}
