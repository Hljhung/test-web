#include <stdio.h>
static char s[1001];
int main(void){
    int a,b,i,j,t,f=1,sum,ok;
    int fb[]={0,1,2,3,5,8,13,21,34};
    for(i=2;i*i<=1000;i++) if(!s[i]) for(j=i*i;j<=1000;j+=i) s[j]=1;
    if(scanf("%d %d",&a,&b)!=2) return 0;
    if(a>b){ t=a; a=b; b=t; }
    for(i=a;i<=b;i++){
        if(i<2||s[i]) continue;
        t=i; sum=0;
        while(t){ sum+=t%10; t/=10; }
        ok=0;
        for(j=0;j<9;j++) if(fb[j]==sum) ok=1;
        if(!ok) continue;
        if(!f) printf(" ");
        printf("%d",i);
        f=0;
    }
    printf("\n");
    return 0;
}
