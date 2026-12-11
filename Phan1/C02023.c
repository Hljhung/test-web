#include <stdio.h>
int main(void){
    int a,b,i,j,mn,base;
    if(scanf("%d %d",&a,&b)!=2) return 0;
    base=a>b?a:b;
    for(i=0;i<a;i++){
        for(j=0;j<b;j++){
            mn=i<j?i:j;
            printf("%c",'a'+base-1-mn);
        }
        printf("\n");
    }
    return 0;
}
