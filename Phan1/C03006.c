#include <stdio.h>
int main(void){
    int t,k;
    if(scanf("%d",&t)!=1) return 0;
    for(k=1;k<=t;k++){
        long long n; int p,c;
        scanf("%lld",&n);
        printf("Test %d:",k);
        for(p=2;(long long)p*p<=n;p++){
            if(n%p) continue;
            c=0;
            while(n%p==0){ n/=p; c++; }
            printf(" %d(%d)",p,c);
        }
        if(n>1) printf(" %lld(1)",n);
        printf("\n");
    }
    return 0;
}
