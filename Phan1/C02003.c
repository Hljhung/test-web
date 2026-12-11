#include <stdio.h>
int main(void){
    int n,i,j;
    if(scanf("%d",&n)!=1) return 0;
    for(i=0;i<n;i++){
        for(j=0;j<n;j++){
            if(i==0||i==n-1||j==0||j==n-1) printf("*");
            else printf(".");
        }
        printf("\n");
    }
    return 0;
}
