#include <stdio.h>
int main(void){
    int a,b,i,j,ii,v;
    if(scanf("%d %d",&a,&b)!=2) return 0;
    for(i=0;i<a;i++){
        ii=i<b-1?i:b-1;
        for(j=0;j<b;j++){
            if(j<b-ii) v=ii+j;
            else v=ii-1-(j-(b-ii));
            printf("%c",'A'+v);
        }
        printf("\n");
    }
    return 0;
}
