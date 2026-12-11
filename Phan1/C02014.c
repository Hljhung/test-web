#include <stdio.h>
int main(void){
    int n,i,j,s,d1,d2;
    if(scanf("%d",&n)!=1) return 0;
    s=2*n-1;
    for(i=0;i<s;i++){
        for(j=0;j<s;j++){
            d1=i>n-1?i-(n-1):n-1-i;
            d2=j>n-1?j-(n-1):n-1-j;
            printf("%d",(d1>d2?d1:d2)+1);
        }
        printf("\n");
    }
    return 0;
}
