#include <stdio.h>
int main(void){
    int n,i,j,s,x;
    if(scanf("%d",&n)!=1) return 0;
    s=1;
    for(i=0;i<n;i++){
        if(i%2==0){
            for(j=0;j<=i;j++){
                if(j>0) printf(" ");
                printf("%d",s+j);
            }
        } else {
            for(j=0;j<=i;j++){
                if(j>0) printf(" ");
                printf("%d",s+i-j);
            }
        }
        s+=i+1;
        printf("\n");
    }
    return 0;
}
