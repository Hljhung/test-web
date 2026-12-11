#include <stdio.h>
#include <math.h>
int main(void){
    int t;
    long long n,i;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%lld",&n);
        int ok = n>=2;
        if(ok){
            if(n%2==0 && n!=2) ok=0;
            else for(i=3;i*i<=n;i+=2) if(n%i==0){ ok=0; break; }
        }
        printf("%s\n", ok ? "YES" : "NO");
    }
    return 0;
}
