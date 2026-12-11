#include <stdio.h>
static long long C(int n,int k){
    if(k==0||k==n) return 1;
    return C(n-1,k-1)+C(n-1,k);
}
int main(void){
    int n,i,j;
    if(scanf("%d",&n)!=1) return 0;
    for(i=0;i<n;i++){
        for(j=0;j<=i;j++){
            if(j) printf(" ");
            printf("%lld",C(i,j));
        }
        printf("\n");
    }
    return 0;
}
