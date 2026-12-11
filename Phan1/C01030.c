#include <stdio.h>
int main(void){
    int t;
    long long n,i;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%lld",&n);
        int first=1;
        for(i=2;i*i<=n;i++){
            while(n%i==0){ if(!first) printf(" "); printf("%lld", i); first=0; n/=i; }
        }
        if(n>1){ if(!first) printf(" "); printf("%lld", n); }
        printf("\n");
    }
    return 0;
}
