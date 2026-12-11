#include <stdio.h>
int main(void){
    int n,i,j;
    if(scanf("%d",&n)!=1) return 0;
    for(i=0;i<n;i++){
        for(j=1;j<=2*i+1;j++) printf("%d",j);
        printf("\n");
    }
    return 0;
}
