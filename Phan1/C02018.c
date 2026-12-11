#include <stdio.h>
int main(void){
    int n,i,j,k,x;
    if(scanf("%d",&n)!=1) return 0;
    for(i=0;i<n;i++){
        for(k=0;k<n-1-i;k++) printf("~");
        x=1;
        for(j=0;j<=i;j++){
            printf("%d",x);
            x+=2;
        }
        x-=4;
        for(j=0;j<i;j++){
            printf("%d",x);
            x-=2;
        }
        printf("\n");
    }
    return 0;
}
