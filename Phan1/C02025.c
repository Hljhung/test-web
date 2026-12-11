#include <stdio.h>
int main(void){
    int a,b,i,j,v;
    if(scanf("%d %d",&a,&b)!=2) return 0;
    for(i=0;i<a;i++){
        for(j=0;j<b;j++){
            v=i+j-1;
            if(v>b-2) v=b-2;
            printf("%c",'A'+v);
        }
        printf("\n");
    }
    return 0;
}
