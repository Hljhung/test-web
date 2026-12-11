#include <stdio.h>
int main(void){
    int t;
    long long n,last;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%lld",&n);
        last=n%10;
        while(n>=10) n/=10;
        printf("%s\n", n==last ? "YES" : "NO");
    }
    return 0;
}
