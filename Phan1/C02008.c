#include <stdio.h>
int main(void){
    int n,i,j;
    if(scanf("%d",&n)!=1) return 0;
    for(i=0;i<n;i++){
        if(i==0||i==n-1){
            for(j=0;j<=i;j++) printf("*");
        } else {
            printf("*");
            for(j=0;j<i-1;j++) printf(".");
            printf("*");
        }
        printf("\n");
    }
    return 0;
}
