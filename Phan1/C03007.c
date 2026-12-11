#include <stdio.h>
static char s[1000001];
static int pal(int x){
    int r=0,t=x;
    while(t){ r=r*10+t%10; t/=10; }
    return r==x;
}
int main(void){
    int t,a,b,i,cnt;
    long long j;
    s[0]=s[1]=1;
    for(i=2;(long long)i*i<=1000000;i++) if(!s[i]) for(j=(long long)i*i;j<=1000000;j+=i) s[j]=1;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        if(scanf("%d %d",&a,&b)!=2) break;
        if(a>b){ i=a; a=b; b=i; }
        cnt=0;
        for(i=a;i<=b;i++){
            if(s[i]||!pal(i)) continue;
            if(cnt&&cnt%10==0) printf("\n");
            printf("%d ",i);
            cnt++;
        }
        if(cnt) printf("\n");
        if(t) printf("\n");
    }
    return 0;
}