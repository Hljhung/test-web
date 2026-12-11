#include <stdio.h>
int main(void){
    int n,i;
    long long a=0,b=1,c;
    if(scanf("%d",&n)!=1) return 0;
    for(i=0;i<n;i++){
        if(i) printf(" ");
        printf("%lld",a);
        c=a+b; a=b; b=c;
    }
    printf("\n");
    return 0;
}
