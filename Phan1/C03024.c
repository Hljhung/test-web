#include <stdio.h>
static int sdig(int x){ int s=0; while(x){ s+=x%10; x/=10; } return s; }
int main(void){
    int a,b;
    if(scanf("%d %d",&a,&b)!=2) return 0;
    if(sdig(a)>sdig(b)) printf("%d %d\n",b,a);
    else printf("%d %d\n",a,b);
    return 0;
}
