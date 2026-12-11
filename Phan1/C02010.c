#include <stdio.h>
int main(void){
    int h,w,i,j,inc;
    if(scanf("%d %d",&h,&w)!=2) return 0;
    for(i=0;i<h;i++){
        inc = w - i;
        if(inc < 1) inc = 1;
        for(j=0;j<inc;j++) printf("%d", i+j+1);
        for(j=w-inc-1;j>=0;j--) printf("%d", j+1);
        printf("\n");
    }
    return 0;
}
