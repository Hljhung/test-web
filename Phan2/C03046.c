#include <stdio.h>
int main(void){
    int t;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        int n,half,lim=1,base,d[8];
        scanf("%d",&n);
        half=(n+1)/2;
        for(int i=1;i<half;i++) lim*=10;
        base=lim;
        for(int x=base;x<base*10;x++){
            int m=x,sum=0,bad=0;
            for(int i=half-1;i>=0;i--){ d[i]=m%10; m/=10; }
            for(int i=0;i<half;i++){ if(d[i]==4){ bad=1; break; } sum+=d[i]; }
            if(bad) continue;
            sum*=2;
            if(n%2) sum-=d[half-1];
            if(sum%10) continue;
            for(int i=0;i<half;i++) printf("%d",d[i]);
            for(int i=half-1-(n%2);i>=0;i--) printf("%d",d[i]);
            printf(" ");
        }
        printf("\n");
    }
    return 0;
}
