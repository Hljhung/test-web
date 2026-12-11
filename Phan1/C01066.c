#include <stdio.h>
int main(void){
    long long a,b,c,m;
    if(scanf("%lld %lld %lld",&a,&b,&c)!=3) return 0;
    m=a; if(b<m) m=b; if(c<m) m=c;
    printf("%lld\n", m);
    return 0;
}
