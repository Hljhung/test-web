#include <stdio.h>
int main(void){
    int n,i,j,k;
    if(scanf("%d",&n)!=1) return 0;
    k=0;
    for(i=0;i<n;i++){
        int a[32];
        for(j=0;j<=i;j++) a[j]=k++;
        for(j=0;j<=i;j++){
            char c='a'+(i%2==0? a[j] : a[i-j]);
            if(j>0) printf(" ");
            putchar(c);
        }
        printf("\n");
    }
    return 0;
}
