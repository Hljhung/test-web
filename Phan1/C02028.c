#include <stdio.h>
int main(void){
    int n,i,j;
    if(scanf("%d",&n)!=1) return 0;
    for(i=0;i<n;i++){
        for(j=0;j<n-i;j++){
            putchar('A'+2*(i+j));
        }
        printf("\n");
    }
    return 0;
}
