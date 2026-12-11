#include <stdio.h>
int main(void){
    int a,b,i,j,s,v,m;
    if(scanf("%d %d",&a,&b)!=2) return 0;
    m=a>b?a:b;
    for(i=0;i<a;i++){
        s=m-i;
        for(j=0;j<b;j++){
            v=s-j;
            if(v<1) v=2-v;
            printf("%d",v);
        }
        printf("\n");
    }
    return 0;
}
