#include <stdio.h>
int main(void){
    int n,i,j,k;
    if(scanf("%d",&n)!=1) return 0;
    for(i=0;i<n;i++){
        for(k=0;k<n-1-i;k++) printf("~");
        if(i==0||i==n-1){
            for(j=0;j<n;j++) printf("*");
        } else {
            printf("*");
            for(j=0;j<n-2;j++) printf(".");
            printf("*");
        }
        printf("\n");
    }
    return 0;
}
