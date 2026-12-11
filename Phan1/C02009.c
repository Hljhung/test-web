#include <stdio.h>
int main(void){
    int n,i,j,k;
    if(scanf("%d",&n)!=1) return 0;
    for(i=0;i<n;i++){
        for(k=0;k<n-1-i;k++) printf("~");
        for(j=0;j<=i;j++) printf("*");
        printf("\n");
    }
    return 0;
}
