#include <stdio.h>
int main(void){
    int a,b,i,j,x,m,d;
    if(scanf("%d %d",&a,&b)!=2) return 0;
    for(i=0;i<a;i++){
        x=i+1;
        m=x>b?x:b;
        d=x>=m?-1:1;
        for(j=0;j<b;j++){
            printf("%d",x);
            if(d>0){
                x++;
                if(x>m){ x=m-1; d=-1; }
            } else {
                x--;
                if(x<1){ x=2; d=1; }
            }
        }
        printf("\n");
    }
    return 0;
}
