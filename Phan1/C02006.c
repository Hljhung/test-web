#include <stdio.h>
int main(void){
    int a,b,i,j,k;
    if(scanf("%d %d",&a,&b)!=2) return 0;
    for(i=0;i<a;i++){
        for(k=0;k<i;k++) printf("~");
        if(i==0||i==a-1){
            for(j=0;j<b;j++) printf("*");
        } else {
            printf("*");
            for(j=0;j<b-2;j++) printf(".");
            printf("*");
        }
        printf("\n");
    }
    return 0;
}
