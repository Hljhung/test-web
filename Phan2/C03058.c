#include <stdio.h>
int main(void){
    int t;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        int n;
        scanf("%d",&n);
        int big[40]={0},len=1;
        big[0]=1;
        for(int p=2;p<=n;p++){
            int isp=1;
            for(int d=2;d*d<=p;d++) if(p%d==0){ isp=0; break; }
            if(!isp) continue;
            long long q=p;
            while(q*p<=n) q*=p;
            int carry=0;
            for(int i=0;i<len;i++){
                long long cur=(long long)big[i]*q+carry;
                big[i]=(int)(cur%10);
                carry=(int)(cur/10);
            }
            while(carry){ big[len++]=carry%10; carry/=10; }
        }
        for(int i=len-1;i>=0;i--) printf("%d",big[i]);
        printf("\n");
    }
    return 0;
}
