#include <stdio.h>
int main(void){
    int a,b,i,j,k;
    if(scanf("%d %d",&a,&b)!=2) return 0;
    for(i=0;i<a;i++){
        for(k=0;k<i;k++) printf("~");
        for(j=0;j<b;j++) printf("*");
        printf("\n");
    }
    return 0;
}
