#include <stdio.h>
int main(void){
    int t;
    long long n;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%lld",&n);
        printf("%lld\n", n*n);
    }
    return 0;
}
