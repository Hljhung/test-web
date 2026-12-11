#include <stdio.h>
int main(void){
    int n,i,j,m;
    if(scanf("%d",&n)!=1) return 0;
    for(i=0;i<n;i++){
        for(j=0;j<=2*i;j++){
            if(j==0||j==2*i) putchar('@');
            else{
                m=j-1;
                if(2*i-1-j<m) m=2*i-1-j;
                putchar('B'+2*m);
            }
        }
        printf("\n");
    }
    return 0;
}
