#include <stdio.h>
int main(void){
    int n,i;
    if(scanf("%d",&n)!=1) return 0;
    for(i=1;i<=10;i++){ if(i>1) printf(" "); printf("%d", n*i); }
    printf("\n");
    return 0;
}
