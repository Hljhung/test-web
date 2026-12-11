#include <stdio.h>
int main(void){
    int w,h,i,j;
    if(scanf("%d %d",&w,&h)!=2) return 0;
    for(i=0;i<h;i++){
        for(j=0;j<w;j++){
            if(i==0||i==h-1||j==0||j==w-1) printf("*");
            else printf(" ");
        }
        printf("\n");
    }
    return 0;
}
