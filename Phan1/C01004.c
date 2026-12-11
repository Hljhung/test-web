#include <stdio.h>
int main(void){
    int t;
    long long n;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%lld",&n);
        printf("%.15f\n", 1.0/(double)n);
    }
    return 0;
}
