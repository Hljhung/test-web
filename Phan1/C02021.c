#include <stdio.h>
int main(void){
    int n,i,j,v;
    if(scanf("%d",&n)!=1) return 0;
    for(i=0;i<n;i++){
        for(j=0;j<=i;j++){
            v=i+1+j*(n-1)-j*(j-1)/2;
            if(j>0) printf(" ");
            printf("%d",v);
        }
        printf("\n");
    }
    return 0;
}
