#include <stdio.h>
int main(void){
    int n,k;
    if(scanf("%d %d",&n,&k)!=2) return 0;
    long long c=0,m=2;
    while(m<=n){ c+=n/m; m*=2; }
    printf("%s\n",c>=k?"Yes":"No");
    return 0;
}
