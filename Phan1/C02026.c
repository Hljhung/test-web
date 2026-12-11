#include <stdio.h>
int main(void){
    int a,b,i,j,off,v;
    if(scanf("%d %d",&a,&b)!=2) return 0;
    for(i=0;i<a;i++){
        off=a-1-i;
        if(off>b-1) off=b-1;
        for(j=0;j<b;j++){
            v=j+off;
            if(v>b-1) v=b-1;
            printf("%c",'A'+v);
        }
        printf("\n");
    }
    return 0;
}
