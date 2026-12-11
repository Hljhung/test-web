#include <stdio.h>
int main(void){
    int t,n,h,i,d,lim,cnt,sum,mid,tmp;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%d",&n);
        h=(n+1)/2;
        lim=1;
        for(i=1;i<h;i++) lim*=10;
        cnt=0;
        for(i=lim;i<lim*10;i++){
            tmp=i; sum=0;
            for(d=0;d<h;d++){ sum+=tmp%10; tmp/=10; }
            if(n%2){ mid=i%10; sum=2*sum-mid; }
            else sum*=2;
            if(sum%10==0) cnt++;
        }
        printf("%d\n",cnt);
    }
    return 0;
}
