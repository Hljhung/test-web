#include <stdio.h>
int main(void){
    int t;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        long long a,b,c,d;
        scanf("%lld %lld %lld %lld",&a,&b,&c,&d);
        printf("%s\n",(c-a)==(d-b)?"YES":"NO");
    }
    return 0;
}
