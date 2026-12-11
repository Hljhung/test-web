#include <stdio.h>
static int gcd(int a,int b){ int r; while(b){ r=a%b; a=b; b=r; } return a; }
int main(void){
    int a,b,i,j;
    if(scanf("%d %d",&a,&b)!=2) return 0;
    for(i=a;i<=b;i++) for(j=i+1;j<=b;j++) if(gcd(i,j)==1) printf("(%d,%d)\n",i,j);
    return 0;
}
