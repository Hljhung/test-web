#include <stdio.h>

/* N is "not more than 4 digits", but the bound is soft; scan with digit-based
   palindrome testing so larger inputs stay correct and fast. */
int main(void){
    long long n,i,cnt=0;
    int f=1;
    if(scanf("%lld",&n)!=1) return 0;
    for(i=2;i<n;i++){
        int d[24],nd=0,j,bad=0;
        long long x=i;
        while(x){ d[nd++]=(int)(x%10); x/=10; }
        for(j=0;j<nd/2;j++) if(d[j]!=d[nd-1-j]){ bad=1; break; }
        if(bad) continue;
        for(j=0;j<nd;j++) if(d[j]==9){ bad=1; break; }
        if(bad) continue;
        if(!f) printf(" ");
        printf("%lld",i);
        f=0; cnt++;
    }
    printf("\n%lld\n",cnt);
    return 0;
}