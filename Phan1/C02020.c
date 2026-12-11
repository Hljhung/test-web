#include <stdio.h>
int main(void){
    int n,i,j,k;
    if(scanf("%d",&n)!=1) return 0;
    for(i=0;i<n;i++){
        for(k=0;k<n-1-i;k++) printf("~");
        for(j=1;j<=i+1;j++) printf("%d",2*j);
        for(j=i;j>=1;j--) printf("%d",2*j);
        printf("\n");
    }
    return 0;
}
